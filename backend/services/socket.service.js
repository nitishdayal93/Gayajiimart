import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import User from '../models/user.model.js';

let io = null;

/**
 * MULTI-INSTANCE SCALABILITY DOCUMENTATION
 * 
 * If this application is deployed across multiple Node.js instances behind a Load Balancer (e.g., AWS ALB, Cloudflare),
 * you MUST configure a shared adapter like `@socket.io/redis-adapter` so events emitted on Node 1 reach clients connected to Node 2.
 * 
 * To implement this in the future:
 * 1. Install required packages: `npm install @socket.io/redis-adapter redis`
 * 2. Configure Redis clients and the adapter:
 *    ```javascript
 *    import { createClient } from 'redis';
 *    import { createAdapter } from '@socket.io/redis-adapter';
 *    
 *    const pubClient = createClient({ url: process.env.REDIS_URL });
 *    const subClient = pubClient.duplicate();
 *    
 *    await Promise.all([pubClient.connect(), subClient.connect()]);
 *    io.adapter(createAdapter(pubClient, subClient));
 *    ```
 * 3. Ensure your Load Balancer is configured for Sticky Sessions (Session Affinity) if not using WebSockets exclusively.
 */

export const initSocket = (server) => {
  const parseOrigins = (val) =>
    (val || '')
      .split(',')
      .map((s) => s.trim().replace(/\/+$/, ''))
      .filter(Boolean);

  const allowedOrigins = process.env.NODE_ENV === 'production'
    ? parseOrigins(process.env.FRONTEND_URL)
    : ['http://localhost:5173', 'http://127.0.0.1:5173', 'http://localhost:3000', 'http://127.0.0.1:3000', ...parseOrigins(process.env.FRONTEND_URL)];

  io = new Server(server, {
    cors: {
      origin: function (origin, callback) {
        if (!origin || allowedOrigins.includes(origin)) {
          callback(null, true);
        } else {
          callback(new Error('Not allowed by CORS'));
        }
      },
      credentials: true
    }
  });

  // Authentication Middleware
  io.use(async (socket, next) => {
    try {
      // Allow token from auth.token or query string or cookie (though usually frontend passes in auth)
      const token = socket.handshake.auth?.token || socket.handshake.query?.token;
      
      if (!token) {
        return next(new Error('Authentication error: No token provided'));
      }

      if (!process.env.JWT_SECRET) {
        throw new Error('Server configuration error: Missing JWT_SECRET');
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      if (!decoded || !decoded.userId) {
        return next(new Error('Authentication error: Invalid token payload'));
      }

      // Security check: Verify user identity and status directly from the database
      const user = await User.findById(decoded.userId).select('role status name email agentApprovalStatus').lean();
      if (!user) {
        return next(new Error('Authentication error: User no longer exists'));
      }

      if (user.status === 'blocked' || (user.role === 'DELIVERY_AGENT' && (user.agentApprovalStatus === 'BLOCKED' || user.agentApprovalStatus === 'REJECTED'))) {
        return next(new Error('Authentication error: Account is deactivated or blocked'));
      }

      // Role and status MUST be derived strictly from server database record, never client payload
      socket.userId = user._id.toString();
      socket.role = user.role;
      socket.userStatus = user.status;
      socket.data = socket.data || {};
      socket.data.userId = user._id.toString();
      socket.data.role = user.role;
      socket.data.userStatus = user.status;
      
      next();
    } catch (error) {
      console.error(`Socket auth failed for ID ${socket.id}: ${error.message}`);
      next(new Error('Authentication error: Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    // Automatically join only the specific verified user's private room upon connection
    if (socket.userId) {
      socket.join(`user_${socket.userId}`);
    }

    // Packet middleware: continuous revalidation of account status on incoming events
    socket.use(async (packet, next) => {
      try {
        if (!socket.userId) {
          return next(new Error('Unauthenticated socket'));
        }
        const freshUser = await User.findById(socket.userId).select('status role').lean();
        if (!freshUser || freshUser.status === 'blocked') {
          socket.emit('error', 'Account has been deactivated or blocked');
          socket.disconnect(true);
          return next(new Error('Account is deactivated or blocked'));
        }
        socket.userStatus = freshUser.status;
        socket.role = freshUser.role;
        next();
      } catch (err) {
        next(err);
      }
    });

    // Admin room authorization: NEVER trust client-provided role arguments.
    // Only users with server-verified admin roles in active status can join 'admin_room'.
    socket.on('join_admin_room', async () => {
      try {
        const freshUser = await User.findById(socket.userId).select('status role').lean();
        if (!freshUser || freshUser.status === 'blocked') {
          socket.emit('error', 'Unauthorized to join admin room');
          socket.disconnect(true);
          return;
        }

        const adminRoles = ['admin', 'SUPER_ADMIN', 'ADMIN', 'PRODUCT_MANAGER', 'ORDER_MANAGER', 'DELIVERY_MANAGER'];
        const userRole = String(freshUser.role || '').toUpperCase();
        const isAuthorizedAdmin = adminRoles.map(r => r.toUpperCase()).includes(userRole);

        if (isAuthorizedAdmin && freshUser.status === 'active') {
          socket.join('admin_room');
        } else {
          socket.emit('error', 'Unauthorized to join admin room');
        }
      } catch (err) {
        socket.emit('error', 'Authorization check failed');
      }
    });

    socket.on('disconnect', (reason) => {
      // Normal disconnects don't need noisy logs, just track cleanup if necessary
    });

    socket.on('error', (err) => {
      console.error(`Socket error on client ${socket.id}:`, err.message);
    });
  });

  return io;
};

export const getIO = () => {
  return io;
};

export const emitToUser = (userId, event, data) => {
  if (io) {
    io.to(`user_${userId}`).emit(event, data);
  }
};

export const emitToAdmin = (event, data) => {
  if (io) {
    io.to('admin_room').emit(event, data);
  }
};

/**
 * Disconnects all active sockets for a specific user.
 * Called immediately when a user account (admin, customer, or agent) is blocked or deactivated.
 * Does NOT disconnect any unrelated users.
 */
export const disconnectUserSockets = async (userId) => {
  if (!io || !userId) return;
  const roomName = `user_${userId.toString()}`;
  try {
    io.to(roomName).emit('error', 'Account has been deactivated or blocked');
    await io.in(roomName).disconnectSockets(true);
  } catch (err) {
    console.error(`Error disconnecting sockets for user ${userId}:`, err.message);
  }
};

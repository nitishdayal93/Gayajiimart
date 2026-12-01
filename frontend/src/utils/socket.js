let socket = null;
let socketModule = null;

export const connectSocket = async (token, role = 'user') => {
  if (socket) return socket;

  try {
    if (!socketModule) {
      socketModule = await import(/* @vite-ignore */ 'socket.io-client');
    }
    const io = socketModule?.io || socketModule?.default;
    if (!io) return null;

    const apiUrl = import.meta.env.VITE_API_URL;
    const backendUrl = apiUrl ? apiUrl.replace(/\/api\/?$/, '') : window.location.origin;

    socket = io(backendUrl, {
      auth: { token },
      withCredentials: true,
      transports: ['websocket', 'polling']
    });

    socket.on('connect', () => {
      // Role-based room joining
      const adminRoles = ['admin', 'SUPER_ADMIN', 'ADMIN', 'PRODUCT_MANAGER', 'ORDER_MANAGER', 'DELIVERY_MANAGER'];
      if (adminRoles.includes(role?.toUpperCase())) {
        socket.emit('join_admin_room', role);
      }
      // Note: User room auto-joined by backend based on JWT payload
    });

    socket.on('disconnect', () => {
      // Automatic reconnection is handled by Socket.io unless disconnected manually
    });

    socket.on('connect_error', (err) => {
      console.error('Socket connection error:', err.message);
    });

    return socket;
  } catch (error) {
    console.error('Failed to initialize socket:', error);
    return null;
  }
};

export const disconnectSocket = () => {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
};

export const getSocket = () => socket;

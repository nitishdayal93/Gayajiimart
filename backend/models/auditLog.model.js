import mongoose from 'mongoose';

const auditLogSchema = new mongoose.Schema(
  {
    admin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    adminEmail: { type: String, default: 'admin@gayajiimart.com' },
    action: { type: String, required: true },
    module: { type: String, required: true },
    details: { type: String, default: '' },
    ipAddress: { type: String, default: '' }
  },
  {
    timestamps: true
  }
);

const AuditLog = mongoose.model('AuditLog', auditLogSchema);

export default AuditLog;

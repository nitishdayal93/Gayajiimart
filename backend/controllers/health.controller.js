export const getHealthStatus = (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Gaya Jii Mart API is running',
    timestamp: new Date().toISOString()
  });
};

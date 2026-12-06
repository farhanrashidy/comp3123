const mongoose = require('mongoose');

let connectionPromise;

// Connect to MongoDB
async function connectDatabase(uri) {
  if (!uri) throw new Error('MONGODB_URI is required');

  if (mongoose.connection.readyState === 1) return mongoose.connection;
  if (connectionPromise) return connectionPromise;

  // query filtering and select the application database.
  mongoose.set('strictQuery', true);
  connectionPromise = mongoose.connect(uri, { dbName: 'comp3123_assignment2' })
    .then(() => mongoose.connection)
    .catch((err) => {
      connectionPromise = undefined;
      throw err;
    });

  return connectionPromise;
}

module.exports = connectDatabase;

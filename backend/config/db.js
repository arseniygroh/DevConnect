const {MongoClient} = require('mongodb');

const client = new MongoClient(process.env.MONGO_URI);
let db;

async function connectDB() {
  try {
    await client.connect();
    db = client.db(process.env.DB_NAME);

    await db.collection("teamRequests").createIndex(
      {teamId: 1, userId: 1},
      {
        unique: true,
        partialFilterExpression: {status: "pending"},
      }
    );

    await db.collection("notifications").createIndex({
      userId: 1,
      createdAt: -1,
    });

    await db.collection("notifications").createIndex({
      userId: 1,
      isRead: 1,
      createdAt: -1,
    });

    return db;
  } catch (error) {
    process.exit(1);
  }
}

function getDB() {
  if (!db) {
    throw new Error('Database not initialized');
  }
  return db;
}

module.exports = {connectDB, getDB};

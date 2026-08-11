import mongoose from "mongoose";
const uri = process.env.MONGODB_URI;
if (!uri) { console.error("no MONGODB_URI"); process.exit(1); }
try {
  const m = await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
  console.log("✅ connected; db =", m.connection.name, "; readyState =", m.connection.readyState);
  const admin = await m.connection.db.admin().command({ hello: 1 });
  console.log("   replica set:", admin.setName ?? "(standalone)");
  await m.disconnect();
  process.exit(0);
} catch (e) {
  console.error("❌", e.message);
  process.exit(1);
}

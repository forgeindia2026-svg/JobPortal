require('dotenv').config();
const { connectMongoDB, UserModel } = require('./db');

async function run() {
  await connectMongoDB();
  const users = await UserModel.find({
    $or: [
      { isFollowUpHr: true },
      { name: /Priyadharshini/i }
    ]
  }).lean();

  console.log('FOLLOW_UP_USERS:', JSON.stringify(users.map(u => ({
    id: u.id,
    _id: u._id,
    name: u.name,
    email: u.email,
    referralCode: u.referralCode,
    isFollowUpHr: u.isFollowUpHr,
    followUpAssignedSources: u.followUpAssignedSources
  })), null, 2));

  process.exit(0);
}

run().catch(e => {
  console.error(e);
  process.exit(1);
});

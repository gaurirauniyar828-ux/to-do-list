require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../model/user');
const Task = require('../model/task');

const username = process.argv[2]?.trim().toLowerCase();

const migrateTasks = async () => {
    if (!username) {
        throw new Error('Provide the username that should own unassigned tasks.');
    }

    await mongoose.connect(process.env.MONGO_URI);
    const user = await User.findOne({ username }).select('_id');
    if (!user) {
        throw new Error(`No account found for username "${username}".`);
    }

    const result = await Task.updateMany(
        { $or: [{ user: { $exists: false } }, { user: null }] },
        { $set: { user: user._id } }
    );
    console.log(`Assigned ${result.modifiedCount} unowned task(s) to "${username}".`);
};

migrateTasks()
    .catch((error) => {
        console.error(error.message);
        process.exitCode = 1;
    })
    .finally(() => mongoose.disconnect());

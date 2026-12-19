const mongoose = require('mongoose');
const taskSchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
            index: true
        },
        title: {
            type: String,
            required: [true, 'Task title is required'],
            trim: true,
            maxlength: [100, 'Title should not be more than 100 characters']
        },
        description: {
            type: String,
            trim: true
        },
        isCompleted: {
            type: Boolean,
            default: false
        },
        dueDate: {
            type: Date
        }
    },
    {
        collection: 'tasks',
        timestamps: true,
        toJSON: {
            virtuals: true,
            versionKey: false,
            transform: (_doc, ret) => {
                ret.id = ret._id;
                delete ret._id;
            }
        }
    }
);
module.exports = mongoose.model('Task', taskSchema);
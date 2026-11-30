const mongoose = require('mongoose');

const evaluationSessionSchema = new mongoose.Schema(
  {
    participantCode: { type: String, required: true, trim: true, index: true },
    participantUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    researcherUserId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    startedAt: { type: Date, required: true, default: Date.now },
    completedAt: { type: Date, default: null },
    status: { type: String, enum: ['in_progress', 'completed'], required: true, default: 'in_progress' },
    notes: { type: String, default: '', trim: true },
    masAssessmentId: { type: mongoose.Schema.Types.ObjectId, ref: 'MasAssessment', default: null },
    susSubmissionId: { type: mongoose.Schema.Types.ObjectId, ref: 'SusSubmission', default: null },
    taskAttemptIds: [{ type: mongoose.Schema.Types.ObjectId, ref: 'TaskEvaluation' }]
  },
  { timestamps: true }
);

evaluationSessionSchema.index({ participantUserId: 1, startedAt: -1 });
evaluationSessionSchema.index({ status: 1, startedAt: -1 });

evaluationSessionSchema.methods.toClientObject = function toClientObject() {
  return {
    id: this._id.toString(),
    participantCode: this.participantCode,
    participantUserId: this.participantUserId.toString(),
    researcherUserId: this.researcherUserId.toString(),
    startedAt: this.startedAt,
    completedAt: this.completedAt,
    status: this.status,
    notes: this.notes,
    masAssessmentId: this.masAssessmentId ? this.masAssessmentId.toString() : null,
    susSubmissionId: this.susSubmissionId ? this.susSubmissionId.toString() : null,
    taskAttemptIds: this.taskAttemptIds.map((id) => id.toString())
  };
};

const EvaluationSession = mongoose.model('EvaluationSession', evaluationSessionSchema);

module.exports = EvaluationSession;

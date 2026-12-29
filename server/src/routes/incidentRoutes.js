import { Router } from 'express';
import {
  addTimelineComment,
  createIncident,
  deleteIncident,
  getIncident,
  listIncidents,
  updateIncident,
} from '../controllers/incidentController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createIncidentSchema,
  timelineCommentSchema,
  updateIncidentSchema,
} from '../validators/incidentValidators.js';

const router = Router();

router.use(protect);
router.route('/').get(listIncidents).post(validate(createIncidentSchema), createIncident);
router
  .route('/:id')
  .get(getIncident)
  .patch(validate(updateIncidentSchema), updateIncident)
  .delete(deleteIncident);
router.post('/:id/timeline', validate(timelineCommentSchema), addTimelineComment);

export default router;

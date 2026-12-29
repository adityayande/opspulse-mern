import { Router } from 'express';
import {
  createRunbook,
  deleteRunbook,
  getRunbook,
  listRunbooks,
  updateRunbook,
} from '../controllers/runbookController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createRunbookSchema,
  updateRunbookSchema,
} from '../validators/runbookValidators.js';

const router = Router();

router.use(protect);
router.route('/').get(listRunbooks).post(validate(createRunbookSchema), createRunbook);
router
  .route('/:id')
  .get(getRunbook)
  .patch(validate(updateRunbookSchema), updateRunbook)
  .delete(deleteRunbook);

export default router;

import { Router } from 'express';
import {
  createService,
  deleteService,
  getService,
  listServices,
  updateService,
} from '../controllers/serviceController.js';
import { protect } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  createServiceSchema,
  updateServiceSchema,
} from '../validators/serviceValidators.js';

const router = Router();

router.use(protect);
router.route('/').get(listServices).post(validate(createServiceSchema), createService);
router
  .route('/:id')
  .get(getService)
  .patch(validate(updateServiceSchema), updateService)
  .delete(deleteService);

export default router;

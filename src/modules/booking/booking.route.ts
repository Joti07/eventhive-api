import { Router } from 'express';
import { authenticate } from '../../middleware/auth.middleware';
import { validate } from '../../middleware/validate.middleware';
import { idParamSchema } from '../event/event.validation';
import { bookingController } from './booking.controller';
import { createBookingSchema } from './booking.validation';

const router = Router();

router.use(authenticate);

router.post('/', validate({ body: createBookingSchema }), bookingController.create);
router.get('/', bookingController.getMine);
router.patch('/:id/cancel', validate({ params: idParamSchema }), bookingController.cancel);

export default router;

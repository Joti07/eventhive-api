import { Request, Response } from 'express';
import { getUser } from '../../utils/getUser';
import { sendSuccess } from '../../utils/response';
import { bookingService } from './booking.service';

export const bookingController = {
  async create(req: Request, res: Response): Promise<void> {
    const booking = await bookingService.book(getUser(req).id, req.body);
    sendSuccess(res, 201, 'Tickets booked successfully', booking);
  },

  async getMine(req: Request, res: Response): Promise<void> {
    const bookings = await bookingService.listMine(getUser(req).id);
    sendSuccess(res, 200, 'Bookings retrieved successfully', bookings);
  },

  async cancel(req: Request, res: Response): Promise<void> {
    const booking = await bookingService.cancel(getUser(req).id, Number(req.params.id));
    sendSuccess(res, 200, 'Booking cancelled successfully', booking);
  },
};

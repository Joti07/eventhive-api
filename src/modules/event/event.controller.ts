import { Request, Response } from 'express';
import { getUser } from '../../utils/getUser';
import { sendSuccess } from '../../utils/response';
import { eventService } from './event.service';

export const eventController = {
  async create(req: Request, res: Response): Promise<void> {
    const event = await eventService.create(getUser(req).id, req.body);
    sendSuccess(res, 201, 'Event created successfully', event);
  },

  async getAll(_req: Request, res: Response): Promise<void> {
    const search: string | undefined = res.locals.query?.search || undefined;
    const events = await eventService.list(search);
    sendSuccess(res, 200, 'Events retrieved successfully', events);
  },

  async getById(req: Request, res: Response): Promise<void> {
    const event = await eventService.getById(Number(req.params.id));
    sendSuccess(res, 200, 'Event retrieved successfully', event);
  },

  async update(req: Request, res: Response): Promise<void> {
    const event = await eventService.update(Number(req.params.id), getUser(req).id, req.body);
    sendSuccess(res, 200, 'Event updated successfully', event);
  },

  async remove(req: Request, res: Response): Promise<void> {
    await eventService.remove(Number(req.params.id), getUser(req).id);
    sendSuccess(res, 200, 'Event deleted successfully', null);
  },
};

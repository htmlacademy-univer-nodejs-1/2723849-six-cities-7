import {inject, injectable} from 'inversify';
import type {Request, Response} from 'express';
import {Controller} from '../../libs/rest/controller.abstract.js';
import {currentUser} from '../../libs/rest/auth.js';
import {HttpError} from '../../libs/rest/http-error.js';
import {TYPES} from '../../types/di.type.js';
import {asCity} from '../../types/city-name.type.js';
import type {IOfferService} from '../offer/offer-service.interface.js';
import {toOfferPreviewRdo} from '../offer/rdo/offer.rdo.js';

@injectable()
export class CityController extends Controller {
  constructor(@inject(TYPES.OfferService) private readonly offerService: IOfferService) {
    super();
    this.addRoute({path: '/:city/premium', method: 'get', handler: this.premium});
  }

  private async premium(req: Request<Record<string, string>>, res: Response): Promise<void> {
    const city = asCity(req.params.city);
    if (!city) {
      throw new HttpError(400, 'Некорректное название города');
    }

    const offers = await this.offerService.findPremium(city, currentUser(res)?._id.toString());
    this.ok(res, offers.map(toOfferPreviewRdo));
  }
}

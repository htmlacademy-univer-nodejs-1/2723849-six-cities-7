import {plainToInstance} from 'class-transformer';
import {validateSync} from 'class-validator';
import {CreateOfferBodyDto} from '../modules/offer/dto/offer-body.dto.js';
import {CreateUserBody} from '../modules/user/dto/create-user-body.js';
import {MockServerDataType} from '../types/mock-server-data.type';
import {Offer} from '../types/offer.type';
import {UserTypes} from '../types/user-type.type.js';
import {getRandomItem, random} from './random.js';

export function createOffer(data: MockServerDataType): Offer {
  const cityData = getRandomItem(data.cities);
  const city = cityData.city;
  const coordinates = cityData.location;
  return {
    title: getRandomItem(data.titles),
    description: getRandomItem(data.descriptions),
    date: getRandomItem(data.postDates),
    city: city,
    previewImage: getRandomItem(data.previewImages),
    housingImages: data.images.slice(0, 6),
    isPremium: random(0, 2) !== 0,
    isFavorite: random(0, 2) !== 0,
    rating: random(10, 51) / 10,
    housingType: getRandomItem(data.housingTypes),
    roomCount: random(1, 9),
    guestCount: random(1, 11),
    rentPrice: random(100, 100001),
    amenities: data.amenities,
    author: getRandomItem(data.users),
    coordinates: coordinates,
  };
}

export function offerToTSV(offer: Offer): string {
  return [
    offer.title,
    offer.description,
    new Date(offer.date).toISOString(),
    offer.city,
    offer.previewImage,
    offer.housingImages.join(';'),
    offer.isPremium,
    offer.isFavorite,
    offer.rating,
    offer.housingType,
    offer.roomCount,
    offer.guestCount,
    offer.rentPrice,
    offer.amenities.join(';'),
    offer.author.name,
    offer.author.email,
    offer.author.avatar,
    offer.author.password,
    offer.author.type,
    offer.coordinates.latitude,
    offer.coordinates.longitude
  ].join('\t');
}

export function parseOffer(fields: string[]): Omit<Offer, 'isFavorite'> {
  if (fields.length !== 21) {
    throw new Error('Expected 21 fields in TSV row');
  }

  const [
    title,
    description,
    date,
    city,
    previewImage,
    housingImages,
    isPremium,
    isFavorite,
    rating,
    housingType,
    roomCount,
    guestCount,
    rentPrice,
    amenities,
    name,
    email,
    avatar,
    password,
    userType,
    latitude,
    longitude
  ] = fields;

  const normalizedType = userType === 'обычный' ? 'regular' : userType.toLowerCase();
  const authorType = UserTypes.find((type) => type.toLowerCase() === normalizedType);
  if (!authorType) {
    throw new Error('Некорректный тип автора');
  }
  if ([isPremium, isFavorite].some((value) => value !== 'true' && value !== 'false')) {
    throw new Error('Поля isPremium и isFavorite должны содержать true или false');
  }
  if (!/^[1-5](?:\.[0-9])?$/.test(rating) || Number(rating) > 5) {
    throw new Error('Рейтинг должен быть от 1 до 5 с точностью до одного знака после запятой');
  }
  if ([roomCount, guestCount, rentPrice, latitude, longitude].some((value) => value.trim() === '')) {
    throw new Error('Числовые поля предложения должны быть заполнены');
  }

  const offer = plainToInstance(CreateOfferBodyDto, {
    title, description, createdAt: date, city, previewImage,
    images: housingImages.split(';'),
    isPremium: isPremium === 'true',
    type: housingType,
    roomsCount: Number(roomCount),
    guestsCount: Number(guestCount),
    price: Number(rentPrice),
    amenities: amenities.split(';'),
    location: {latitude: Number(latitude), longitude: Number(longitude)}
  });
  const author = plainToInstance(CreateUserBody, {
    name, email, password, avatar: avatar || undefined,
    userType: authorType === 'Pro' ? 'pro' : 'regular'
  });
  const errors = [...validateSync(offer), ...validateSync(author)];
  if (errors.length > 0) {
    throw new Error(`Некорректные поля TSV: ${errors.map((error) => error.property).join(', ')}`);
  }

  return {
    title: offer.title,
    description: offer.description,
    date: new Date(date),
    city: offer.city,
    previewImage,
    housingImages: offer.images,
    isPremium: offer.isPremium,
    rating: Number(rating),
    housingType: offer.type,
    roomCount: offer.roomsCount,
    guestCount: offer.guestsCount,
    rentPrice: offer.price,
    amenities: offer.amenities,
    author: {
      name,
      email,
      avatar: author.avatar,
      password,
      type: authorType
    },
    coordinates: offer.location
  };
}



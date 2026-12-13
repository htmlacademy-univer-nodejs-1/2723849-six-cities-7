import {Type} from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsDefined,
  IsIn,
  IsInt,
  IsISO8601,
  IsObject,
  IsString,
  Length,
  Matches,
  Max,
  Min,
  ValidateIf,
  ValidateNested
} from 'class-validator';
import {Cities} from '../../../types/city-name.type.js';
import type {CityName} from '../../../types/city-name.type.js';
import {HousingTypes} from '../../../types/housing-type.type.js';
import type {HousingType} from '../../../types/housing-type.type.js';
import {AmenitiesTypes} from '../../../types/amenities-type.type.js';
import type {AmenitiesType} from '../../../types/amenities-type.type.js';
import type {CreateOfferDto} from './create-offer.dto.js';
import {LocationDto} from './location.dto.js';
import type {UpdateOfferDto} from './update-offer.dto.js';

const photoReference = /^(?:https?:\/\/[^\s/?#]+(?:[/?#]\S*)?|\/?[^\s:/?#]+(?:\/[^\s:/?#]+)*(?:[?#]\S*)?)$/i;
const publicationTime = /T\d{2}:\d{2}:\d{2}(?:\.\d+)?(?:Z|[+-]\d{2}:\d{2})$/;
const isProvided = (_object: object, value: unknown): boolean => value !== undefined;

export class CreateOfferBodyDto {
  @ValidateIf(isProvided)
  @IsISO8601({strict: true, strictSeparator: true})
  @Matches(publicationTime)
    createdAt?: string;

  @IsString()
  @Length(10, 100)
    title!: string;

  @IsString()
  @Length(20, 1024)
    description!: string;

  @IsIn([...Cities])
    city!: CityName;

  @Matches(photoReference)
    previewImage!: string;

  @IsArray()
  @ArrayMinSize(6)
  @ArrayMaxSize(6)
  @Matches(photoReference, {each: true})
    images!: string[];

  @IsBoolean()
    isPremium!: boolean;

  @IsIn([...HousingTypes])
    type!: HousingType;

  @IsInt()
  @Min(1)
  @Max(8)
    roomsCount!: number;

  @IsInt()
  @Min(1)
  @Max(10)
    guestsCount!: number;

  @IsInt()
  @Min(100)
  @Max(100000)
    price!: number;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsIn([...AmenitiesTypes], {each: true})
    amenities!: AmenitiesType[];

  @IsDefined()
  @IsObject()
  @ValidateNested()
  @Type(() => LocationDto)
    location!: LocationDto;
}

export class UpdateOfferBodyDto {
  @ValidateIf(isProvided)
  @IsISO8601({strict: true, strictSeparator: true})
  @Matches(publicationTime)
    createdAt?: string;

  @ValidateIf(isProvided)
  @IsString()
  @Length(10, 100)
    title?: string;

  @ValidateIf(isProvided)
  @IsString()
  @Length(20, 1024)
    description?: string;

  @ValidateIf(isProvided)
  @IsIn([...Cities])
    city?: CityName;

  @ValidateIf(isProvided)
  @Matches(photoReference)
    previewImage?: string;

  @ValidateIf(isProvided)
  @IsArray()
  @ArrayMinSize(6)
  @ArrayMaxSize(6)
  @Matches(photoReference, {each: true})
    images?: string[];

  @ValidateIf(isProvided)
  @IsBoolean()
    isPremium?: boolean;

  @ValidateIf(isProvided)
  @IsIn([...HousingTypes])
    type?: HousingType;

  @ValidateIf(isProvided)
  @IsInt()
  @Min(1)
  @Max(8)
    roomsCount?: number;

  @ValidateIf(isProvided)
  @IsInt()
  @Min(1)
  @Max(10)
    guestsCount?: number;

  @ValidateIf(isProvided)
  @IsInt()
  @Min(100)
  @Max(100000)
    price?: number;

  @ValidateIf(isProvided)
  @IsArray()
  @ArrayMinSize(1)
  @ArrayUnique()
  @IsIn([...AmenitiesTypes], {each: true})
    amenities?: AmenitiesType[];

  @ValidateIf(isProvided)
  @IsObject()
  @ValidateNested()
  @Type(() => LocationDto)
    location?: LocationDto;
}

export function toOfferData(body: UpdateOfferBodyDto): UpdateOfferDto {
  const data: UpdateOfferDto = {};
  if (body.createdAt !== undefined) {
    data.date = new Date(body.createdAt);
  }
  if (body.title !== undefined) {
    data.title = body.title;
  }
  if (body.description !== undefined) {
    data.description = body.description;
  }
  if (body.city !== undefined) {
    data.city = body.city;
  }
  if (body.previewImage !== undefined) {
    data.previewImage = body.previewImage;
  }
  if (body.images !== undefined) {
    data.housingImages = body.images;
  }
  if (body.isPremium !== undefined) {
    data.isPremium = body.isPremium;
  }
  if (body.type !== undefined) {
    data.housingType = body.type;
  }
  if (body.roomsCount !== undefined) {
    data.roomCount = body.roomsCount;
  }
  if (body.guestsCount !== undefined) {
    data.guestCount = body.guestsCount;
  }
  if (body.price !== undefined) {
    data.rentPrice = body.price;
  }
  if (body.amenities !== undefined) {
    data.amenities = body.amenities;
  }
  if (body.location !== undefined) {
    data.coordinates = body.location;
  }
  return data;
}

export function toCreateOfferData(body: CreateOfferBodyDto, author: CreateOfferDto['author']): CreateOfferDto {
  return {
    ...(body.createdAt === undefined ? {} : {date: new Date(body.createdAt)}),
    title: body.title,
    description: body.description,
    city: body.city,
    previewImage: body.previewImage,
    housingImages: body.images,
    isPremium: body.isPremium,
    housingType: body.type,
    roomCount: body.roomsCount,
    guestCount: body.guestsCount,
    rentPrice: body.price,
    amenities: body.amenities,
    coordinates: body.location,
    author
  };
}

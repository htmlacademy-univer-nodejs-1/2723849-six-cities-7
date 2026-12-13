import type { History } from 'history';
import type { AxiosInstance, AxiosError } from 'axios';
import { createAsyncThunk } from '@reduxjs/toolkit';

import { BACKEND_URL } from '../api';
import type { CityName, Location, OfferPreview, UserAuth, User, Offer, Comment, CommentAuth, FavoriteAuth, UserRegister, NewOffer } from '../types/types';
import { CityLocation, ApiRoute, AppRoute, HttpCode } from '../const';
import { Token } from '../utils';

type Extra = {
  api: AxiosInstance;
  history: History;
}

export const Action = {
  FETCH_OFFERS: 'offers/fetch',
  FETCH_OFFER: 'offer/fetch',
  POST_OFFER: 'offer/post-offer',
  EDIT_OFFER: 'offer/edit-offer',
  DELETE_OFFER: 'offer/delete-offer',
  FETCH_FAVORITE_OFFERS: 'offers/fetch-favorite',
  FETCH_PREMIUM_OFFERS: 'offers/fetch-premium',
  FETCH_COMMENTS: 'offer/fetch-comments',
  POST_COMMENT: 'offer/post-comment',
  POST_FAVORITE: 'offer/post-favorite',
  LOGIN_USER: 'user/login',
  LOGOUT_USER: 'user/logout',
  FETCH_USER_STATUS: 'user/fetch-status',
  REGISTER_USER: 'user/register'
};

type ApiOfferPreview = Omit<OfferPreview, 'city'> & {
  city: CityName;
  createdAt: string;
  commentCount: number;
};

type ApiUser = {
  id: string;
  name: string;
  email: string;
  userType: 'regular' | 'pro';
  avatar: string;
};

type ApiComment = {
  id: string;
  text: string;
  createdAt: string;
  rating: number;
  author: ApiUser;
};

const toUser = (data: ApiUser): User => {
  const avatar = new URL(data.avatar, BACKEND_URL);
  const avatarUrl =
    avatar.hostname === 'example.com' && avatar.pathname.startsWith('/avatars/')
      ? avatar.pathname.replace('/avatars/', '/img/')
      : avatar.href;

  return {
    name: data.name,
    email: data.email,
    isPro: data.userType === 'pro',
    avatarUrl,
  };
};

const toComment = (data: ApiComment): Comment => ({
  id: data.id,
  comment: data.text,
  date: data.createdAt,
  rating: data.rating,
  user: toUser(data.author),
});

type ApiOffer = ApiOfferPreview & {
  description: string;
  images: string[];
  roomsCount: number;
  guestsCount: number;
  amenities: string[];
  location: Location;
  author: ApiUser
};
const toOfferImageUrl = (image: string): string => {
  if (image.startsWith('/static/') || image.startsWith('/uploads/')) {
    return new URL(image, BACKEND_URL).href;
  }

  return image.includes('/') ? image : `/img/${image}`;
};

const toOfferPreview = (data: ApiOfferPreview): OfferPreview => ({
  ...data,
  previewImage: toOfferImageUrl(data.previewImage),
  city: {
    name: data.city,
    location: CityLocation[data.city],
  },
});

const toOffer = (data: ApiOffer): Offer => ({
  ...toOfferPreview(data),
  description: data.description,
  images: data.images.map(toOfferImageUrl),
  bedrooms: data.roomsCount,
  maxAdults: data.guestsCount,
  goods: data.amenities,
  location: data.location,
  host: toUser(data.author),
});

export const fetchOffers = createAsyncThunk<OfferPreview[], undefined, { extra: Extra }>(
  Action.FETCH_OFFERS,
  async (_, { extra }) => {
    const {data} = await extra.api.get<ApiOfferPreview[]>(ApiRoute.Offers);
    return data.map(toOfferPreview);
  });

export const fetchFavoriteOffers = createAsyncThunk<OfferPreview[], undefined, { extra: Extra }>(
  Action.FETCH_FAVORITE_OFFERS,
  async (_, { extra }) => {
    const {data} = await extra.api.get<ApiOfferPreview[]>(ApiRoute.Favorite);
    return data.map(toOfferPreview);
  });

export const fetchOffer = createAsyncThunk<Offer, Offer['id'], { extra: Extra }>(
  Action.FETCH_OFFER,
  async (id, { extra }) => {
    const { api, history } = extra;

    try {
      const { data } = await api.get<ApiOffer>(`${ApiRoute.Offers}/${id}`);

      return toOffer(data);
    } catch (error) {
      const axiosError = error as AxiosError;

      if (axiosError.response?.status === HttpCode.NotFound) {
        history.push(AppRoute.NotFound);
      }

      return Promise.reject(error);
    }
  });

export const postOffer = createAsyncThunk<void, NewOffer, { extra: Extra }>(
  Action.POST_OFFER,
  async (newOffer, {extra, dispatch}) => {
    const {api, history} = extra;
    const {data} = await api.post<Pick<ApiOffer, 'id'>>(ApiRoute.Offers, {
      title: newOffer.title,
      description: newOffer.description,
      city: newOffer.city.name,
      previewImage: newOffer.previewImage,
      images: newOffer.images,
      isPremium: newOffer.isPremium,
      type: newOffer.type,
      roomsCount: newOffer.bedrooms,
      guestsCount: newOffer.maxAdults,
      price: newOffer.price,
      amenities: newOffer.goods,
      location: newOffer.location,
    });

    void dispatch(fetchOffers());
    history.push(`${AppRoute.Property}/${data.id}`);
  }
);

export const editOffer = createAsyncThunk<void, Offer, { extra: Extra }>(
  Action.EDIT_OFFER,
  async (offer, { extra }) => {
    const { api, history } = extra;
    const { data } = await api.patch<Offer>(`${ApiRoute.Offers}/${offer.id}`, offer);
    history.push(`${AppRoute.Property}/${data.id}`);
  });

export const deleteOffer = createAsyncThunk<void, string, { extra: Extra }>(
  Action.DELETE_OFFER,
  async (id, { extra }) => {
    const { api, history } = extra;
    await api.delete(`${ApiRoute.Offers}/${id}`);
    history.push(AppRoute.Root);
  });

export const fetchPremiumOffers = createAsyncThunk<OfferPreview[], string, { extra: Extra }>(
  Action.FETCH_PREMIUM_OFFERS,
  async (cityName, { extra }) => {
    const {data} = await extra.api.get<ApiOfferPreview[]>(
      `${ApiRoute.Premium}/${encodeURIComponent(cityName)}/premium`
    );
    return data.map(toOfferPreview);
  });

export const fetchComments = createAsyncThunk<Comment[], Offer['id'], { extra: Extra }>(
  Action.FETCH_COMMENTS,
  async (id, { extra }) => {
    const { data } = await extra.api.get<ApiComment[]>(`${ApiRoute.Offers}/${id}/comments`);

    return data.map(toComment);
  });

export const fetchUserStatus = createAsyncThunk<
  UserAuth['email'] | null,
  undefined,
  { extra: Extra }
>(
  Action.FETCH_USER_STATUS,
  async (_, {extra}) => {
    if (!Token.get()) {
      return null;
    }

    try {
      const {data} = await extra.api.get<Pick<User, 'email'>>(ApiRoute.Login);
      return data.email;
    } catch (error) {
      if ((error as AxiosError).response?.status === HttpCode.NoAuth) {
        Token.drop();
        return null;
      }

      throw error;
    }
  }
);

export const loginUser = createAsyncThunk<
  UserAuth['email'],
  UserAuth,
  { extra: Extra }
>(
  Action.LOGIN_USER,
  async ({email, password}, {extra, dispatch}) => {
    const {api, history} = extra;
    const {data} = await api.post<{ token: string }>(
      ApiRoute.Login,
      {email, password},
    );

    Token.save(data.token);
    dispatch(fetchOffers());
    dispatch(fetchFavoriteOffers());
    history.push(AppRoute.Root);

    return email;
  }
);


export const logoutUser = createAsyncThunk<void, undefined, { extra: Extra }>(
  Action.LOGOUT_USER,
  async (_, { extra }) => {
    const { api } = extra;
    await api.delete(ApiRoute.Logout);

    Token.drop();
  });

export const registerUser = createAsyncThunk<void, UserRegister, { extra: Extra }>(
  Action.REGISTER_USER,
  async ({email, password, name, isPro}, {extra}) => {
    const {api, history} = extra;

    await api.post(ApiRoute.Register, {
      name,
      email,
      password,
      userType: isPro ? 'pro' : 'regular',
    });

    history.push(AppRoute.Login);
  }
);

export const postComment = createAsyncThunk<Comment, CommentAuth, { extra: Extra }>(
  Action.POST_COMMENT,
  async ({ id, comment, rating }, { extra }) => {
    const { data } = await extra.api.post<ApiComment>(`${ApiRoute.Offers}/${id}/comments`, { text: comment, rating });

    return toComment(data);
  });

export const postFavorite = createAsyncThunk<Offer, FavoriteAuth, { extra: Extra }>(
  Action.POST_FAVORITE,
  async ({ id, status }, { extra }) => {
    const { api, history } = extra;

    try {
      const { data } = await api.post<Offer>(`${ApiRoute.Favorite}/${id}/${status}`);

      return data;
    } catch (error) {
      const axiosError = error as AxiosError;

      if (axiosError.response?.status === HttpCode.NoAuth) {
        history.push(AppRoute.Login);
      }

      return Promise.reject(error);
    }
  });


import { configureStore } from '@reduxjs/toolkit';

import { createAPI } from '../api';
import { rootReducer } from './root-reducer';
import { fetchOffers, fetchFavoriteOffers, fetchUserStatus } from './action';
import history from '../history';

const api = createAPI();
const store = configureStore({
  reducer: rootReducer,
  middleware: (getDefaultMiddleware) => getDefaultMiddleware({
    thunk: {
      extraArgument: {
        api,
        history
      },
    },
  }),
});

void store.dispatch(fetchUserStatus()).then((result) => {
  void store.dispatch(fetchOffers());

  if (fetchUserStatus.fulfilled.match(result) && result.payload !== null) {
    void store.dispatch(fetchFavoriteOffers());
  }
});

export default store;

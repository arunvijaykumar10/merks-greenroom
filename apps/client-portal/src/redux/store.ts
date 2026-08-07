import type { TypedUseSelectorHook } from 'react-redux';

import _ from 'lodash';
import storage from 'redux-persist/lib/storage';
import { persistStore, persistReducer } from 'redux-persist';
import { configureStore, combineReducers } from '@reduxjs/toolkit';
import { useDispatch as useAppDispatch, useSelector as useAppSelector } from 'react-redux';

import api from './api';
import appSlice from './slice/app';
import authSlice from './slice/auth';
import { listenerMiddleware } from './middle-wares';

// ----------------------------------------------------------------------
const rootPersistConfig = {
  key: 'root',
  storage,
  keyPrefix: 'redux-',
  whitelist: ['formData'],
};

const apiReducers = _.reduce(api, (acc, val) => ({ ...acc, [val.reducerPath]: val.reducer }), {});

const rootReducer = combineReducers({
  ...apiReducers,
  auth: persistReducer(
    {
      key: 'auth',
      storage,
      keyPrefix: 'redux-',
      whitelist: ['account'],
    },
    authSlice
  ),
  app: persistReducer(
    {
      key: 'app',
      storage,
      keyPrefix: 'redux-',
      whitelist: ['company'],
    },
    appSlice
  ),
});

const apiMiddlewares = _.map(api, 'middleware');

export type RootState = ReturnType<typeof rootReducer>;

export type AppDispatch = typeof store.dispatch;

const store = configureStore({
  reducer: persistReducer(rootPersistConfig, rootReducer),
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: false,
      immutableCheck: false,
    })
      .concat(apiMiddlewares)
      .concat(listenerMiddleware.middleware),
});

const persistor = persistStore(store);

const { dispatch } = store;

const useSelector: TypedUseSelectorHook<RootState> = useAppSelector;

const useDispatch = () => useAppDispatch<AppDispatch>();

const resetStore = () => {
  _.map(api, (apiInstance) => dispatch(apiInstance.util.resetApiState()));
};

export { store, dispatch, persistor, resetStore, useSelector, useDispatch };

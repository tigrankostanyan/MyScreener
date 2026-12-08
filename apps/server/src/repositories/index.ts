import userRepo from './user.js';
import sessionRepo from './session.js';
import alertRepo from './alert.js';
import watchlistRepo from './watchlist.js';
import blacklistRepo from './blacklist.js';
import telegramRepo from './telegram.js';
import wallRepo from './wall.js';
import subscriptionRepo from './subscription.js';
import paymentProofRepo from './paymentProof.js';
import notificationRepo from './notification.js';
import { ExchangeAccountRepository } from './ExchangeAccountRepository.js';
import { TradingOrderRepository } from './TradingOrderRepository.js';

export {
  userRepo,
  sessionRepo,
  alertRepo,
  watchlistRepo,
  blacklistRepo,
  telegramRepo,
  wallRepo,
  subscriptionRepo,
  paymentProofRepo,
  notificationRepo,
  ExchangeAccountRepository,
  TradingOrderRepository,
};

export default {
  user: userRepo,
  session: sessionRepo,
  alert: alertRepo,
  watchlist: watchlistRepo,
  blacklist: blacklistRepo,
  telegram: telegramRepo,
  wall: wallRepo,
  subscription: subscriptionRepo,
  paymentProof: paymentProofRepo,
  notification: notificationRepo,
  exchangeAccount: new ExchangeAccountRepository(),
  tradingOrder: new TradingOrderRepository(),
};

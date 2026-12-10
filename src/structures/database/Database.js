const connection = require("./connection");
const accounts = require("./accounts");
const wishlist = require("./wishlist");
const settings = require("./settings");
const analytics = require("./analytics");
const storeStats = require("./storeStats");
const nightmarketStats = require("./nightmarketStats");
const userSettings = require("./userSettings");
const presence = require("./presence");

module.exports = {
  ...connection,
  ...accounts,
  ...wishlist,
  ...settings,
  ...analytics,
  ...storeStats,
  ...nightmarketStats,
  ...userSettings,
  ...presence,
};

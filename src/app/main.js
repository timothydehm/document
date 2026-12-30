// Everything is loaded: open the last project
start();
Promise.resolve(boot()).finally(startAddons);

const socket = io();

socket.on("stock:update", product => {
  console.log(`${product.name} снова появилась в магазине`);
});


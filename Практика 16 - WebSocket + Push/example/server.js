const express = require("express");
const http = require("http");
const { Server } = require("socket.io");
const webpush = require("web-push");

const app = express();
const server = http.createServer(app);
const io = new Server(server);
const subscriptions = [];

io.on("connection", socket => {
  socket.on("restock", product => {
    io.emit("stock:update", product);

    const payload = JSON.stringify({
      title: "Новое поступление",
      body: `${product.name} снова доступна`
    });

    subscriptions.forEach(subscription => {
      webpush.sendNotification(subscription, payload).catch(console.error);
    });
  });
});


self.addEventListener("notificationclick", event => {
  event.notification.close();

  if (event.action === "snooze") {
    event.waitUntil(
      fetch(`/snooze?reminderId=${event.notification.data.reminderId}`, {
        method: "POST"
      })
    );
  }
});


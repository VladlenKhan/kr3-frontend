const reminders = new Map();

socket.on("newReminder", reminder => {
  const delay = reminder.reminderTime - Date.now();

  const timeoutId = setTimeout(() => {
    const payload = JSON.stringify({
      title: "Напоминание о релизе",
      body: `${reminder.model} уже скоро доступна`,
      reminderId: reminder.id
    });

    subscriptions.forEach(subscription => {
      webpush.sendNotification(subscription, payload).catch(console.error);
    });
  }, Math.max(delay, 0));

  reminders.set(reminder.id, { timeoutId, reminder });
});


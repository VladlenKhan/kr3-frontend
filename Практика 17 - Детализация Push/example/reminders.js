function saveReminder(model, reminderTime) {
  const reminders = JSON.parse(localStorage.getItem("drop-reminders") || "[]");
  const reminder = { id: Date.now(), model, reminderTime };

  reminders.push(reminder);
  localStorage.setItem("drop-reminders", JSON.stringify(reminders));
  socket.emit("newReminder", reminder);
}


import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true, // Keep for backward compatibility if needed, but add others
    shouldShowBanner: true, // [FIX] New property
    shouldShowList: true,   // [FIX] New property
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

export async function registerForPushNotificationsAsync() {
  try {
    // Check if we are in Expo Go to avoid scary red errors if possible
    // (The native error might still log, but we can try to be safe)

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#FF231F7C',
      });
    }

    // If this throws in Expo Go SDK 53+, we catch it.
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== 'granted') {
      return false;
    }
    return true;
  } catch (error) {
    console.log("Notification init failed (likely Expo Go limitation):", error.message);
    return false;
  }
}

export async function scheduleHabitReminder(habitId, title, hour, minute, daysOfWeek = []) {
  await cancelHabitReminders(habitId);

  if (!daysOfWeek || daysOfWeek.length === 0) {
    await Notifications.scheduleNotificationAsync({
      content: {
        title: "¡Hora de tu hábito! ⏰",
        body: `Es momento de: ${title}`,
        data: { habitId, type: 'habit' },
        sound: true,
      },
      trigger: { hour, minute, repeats: true },
    });
  } else {
    for (let day of daysOfWeek) {
      let expoDay = day + 1;
      await Notifications.scheduleNotificationAsync({
        content: {
          title: "¡No rompas la racha! 🔥",
          body: `Hoy toca: ${title}`,
          data: { habitId, type: 'habit' },
          sound: true,
        },
        trigger: { weekday: expoDay, hour, minute, repeats: true },
      });
    }
  }
}

export async function scheduleStreakWarning() {
  const identifier = 'streak-warning-daily';
  await Notifications.cancelScheduledNotificationAsync(identifier);

  await Notifications.scheduleNotificationAsync({
    identifier: identifier,
    content: {
      title: "⚠️ ¡Tu racha está en peligro!",
      body: "Completa tus hábitos de hoy para mantener tu progreso.",
      sound: true,
      data: { type: 'streak_warning' }
    },
    trigger: {
      hour: 20,
      minute: 0,
      repeats: true
    }
  });
}

export async function cancelHabitReminders(habitId) {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  for (const notification of scheduled) {
    if (notification.content.data?.habitId === habitId) {
      await Notifications.cancelScheduledNotificationAsync(notification.identifier);
    }
  }
}
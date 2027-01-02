import * as Notifications from 'expo-notifications';
import {Platform} from 'react-native';
import {createReminderQueue} from './reminderQueue.mjs';
import {createTranslator} from './i18n.mjs';
Notifications.setNotificationHandler({handleNotification:async()=>({shouldPlaySound:true,shouldSetBadge:false,shouldShowBanner:true,shouldShowList:true})});
export const remindersSupported=true;
export async function askReminders(locale='ko'){
 if(Platform.OS==='android')await Notifications.setNotificationChannelAsync('pantry',{name:createTranslator(locale)('식재료 날짜 알림'),importance:Notifications.AndroidImportance.DEFAULT});
 let result=await Notifications.getPermissionsAsync();if(!result.granted)result=await Notifications.requestPermissionsAsync();return result.granted;
}
export const remindersAllowed=async()=>(await Notifications.getPermissionsAsync()).granted;
export const refreshReminders=createReminderQueue({
 cancelAll:()=>Notifications.cancelAllScheduledNotificationsAsync(),
 isAllowed:remindersAllowed,
 prepare:async locale=>{if(Platform.OS==='android')await Notifications.setNotificationChannelAsync('pantry',{name:createTranslator(locale)('식재료 날짜 알림'),importance:Notifications.AndroidImportance.DEFAULT});},
 schedule:entry=>Notifications.scheduleNotificationAsync({content:{title:entry.title,body:entry.body,sound:true,data:{screen:'pantry'}},trigger:{type:Notifications.SchedulableTriggerInputTypes.DATE,date:new Date(entry.time),channelId:'pantry'}})
});

export async function sendTestReminder(locale='ko'){
 if(!await askReminders(locale))throw Error('휴대폰 설정에서 알림을 허용해 주세요.');
 const t=createTranslator(locale);
 return Notifications.scheduleNotificationAsync({identifier:'hankan-test-notification',content:{title:t('한칸 테스트 알림'),body:t('이 알림이 보이면 기기의 알림 표시를 확인한 거예요.'),sound:true,data:{screen:'pantry'}},trigger:Platform.OS==='android'?{channelId:'pantry'}:null});
}

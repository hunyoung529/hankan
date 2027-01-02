# Hankan Privacy Policy

> **Draft. Do not publish yet.** `[TO CONFIRM: …]` marks anything that could not be verified in the code or that the operator has to decide. Resolve every marker and delete this note before publishing. This draft has not been reviewed by a lawyer.

Effective date: [TO CONFIRM: publication date]

[TO CONFIRM: operator or business name, matching the Google Play developer name] ("we") provides Hankan (한칸), an app for managing the food in your fridge. This policy explains how we handle your information.

## 1. Summary

- You can manage your food without signing in. Your records then stay on your phone.
- If you create an account, your email and food records are stored on a server so they can sync between your devices.
- Photos are not uploaded to our server. Text is read on your phone. However, Google ML Kit, the tool that reads the text, sends device and performance information to Google.
- There are no ads, and we do not sell personal information.

## 2. Information we handle and why

### Sent to our server when you have an account

| Information | Purpose |
|---|---|
| Email address and password (the authentication server stores the password as a hash [TO CONFIRM: based on how Supabase normally works]) | Sign-up, email confirmation, sign-in |
| Account identifier and sign-in tokens | Keeping you signed in and separating accounts |
| Food records: name, ingredient category, quantity and unit, storage place, printed date and its type, whether you confirmed the date, whether it is opened, note, and whether it is sample data | Syncing between devices |
| Record identifier, version, change number, deletion status, and time of last change | Handling duplicates and simultaneous edits |
| IP address, access time, and app or device environment [TO CONFIRM: server log contents are assumed from how Supabase normally works] | Operation and security |

Names and notes are free text. We suggest leaving out sensitive details such as health information.

### Sent to Google when you use photo recognition

The Android app uses Google ML Kit to read text in photos. The photo and the recognized text are processed on your device. According to Google, ML Kit sends Google the following for diagnostics and usage analytics:

- Device manufacturer, model, operating system version, and available hardware accelerators
- App package name and version
- A per-installation identifier, which Google says is not intended to uniquely identify a user or device
- Speed, image format and resolution, input and output size, feature version, event type, and error codes

See [ML Kit Android data disclosure](https://developers.google.com/ml-kit/android-data-disclosure).

### Stored only on your phone

- Food records made without signing in, your shopping list (never sent to our server, even when signed in), and language and reminder settings
- Scheduled date reminders, which contain food names. If Android backup is on, scheduled reminder content may be included in the backup in your own Google account.
- Temporary copies of photos you choose or take. Images the app prepares for recognition are deleted afterwards. Copies made by the photo picker may remain in the app cache.

When you choose to back up, the app creates a file with your food names, dates, notes, and related details, and passes it to the app or location you pick. A copy may remain in the app cache.

## 3. Legal basis

We process account and sync data to provide the service you request. [TO CONFIRM: the applicable legal basis (contract or consent) and any consent step at sign-up. The app currently has no separate consent step.]

## 4. Device permissions

| Permission | When it is used |
|---|---|
| Camera (optional) | When you photograph a food label |
| Photo selection (optional) | When you choose a label photo to read |
| Notifications (optional) | When you turn on date reminders |

You can decline these and enter food by hand.

## 5. Retention and deletion

- **Account and food records on the server**: kept until the account is deleted. Deleting the account also deletes its food records immediately.
- **Food you delete in the app**: the record, including its name and note, stays on the server marked as deleted so that your other devices can remove it too and you can view or restore finished items. It is erased when the account is deleted.
- **Server logs and backups**: [TO CONFIRM: retention period under the current Supabase plan]
- **Records on your phone**: deleting your account in the app also removes that account's food records and shopping list from that phone. Otherwise, records are kept until you clear the app's data or uninstall it. Signing out does not remove that account's records from the phone.
- **ML Kit information received by Google**: handled under Google's policies.

<a id="delete-account"></a>

### How to delete your account

- In the app, while signed in: **Settings > Delete account > Continue to delete account** [TO CONFIRM: publish only after the version with this feature is released]
- Without the app: [account deletion web page](https://hankan.hunyoung529.workers.dev/delete-account/) [TO CONFIRM: publish only after deletion is enabled on the server and verified with a test account]
- Time to complete: immediately once you verify your identity and confirm in the app or on the web page.

Deleting on the web page does not remove records stored on your phone. Deleting in the app does not remove copies on your other devices, records made before signing in, or backup files you exported. Please clear the app data and files on each device. Server logs may remain for the retention period stated above.

## 6. Service providers, international transfer, and sharing

We do not sell personal information or provide it for advertising. We do not give it to third parties except where the law requires it. We rely on these companies to run the service:

| Company | Role | Information | Location |
|---|---|---|---|
| Supabase [TO CONFIRM: contracting entity and contact] | Sign-in and database | Server data listed in section 2 | Seoul region, South Korea. [TO CONFIRM: whether access by the overseas company or its log storage counts as an international transfer] |
| Google LLC [TO CONFIRM: entity, destination countries, and retention] | Diagnostics and usage analytics for the photo text tool (ML Kit) | ML Kit information listed in section 2 | Google servers in the United States and elsewhere, sent over the network when photo recognition runs |
| Cloudflare [TO CONFIRM: entity, log contents, and retention] | Hosting the account deletion web page | Access records such as the IP address and browser details of the device opening the page [TO CONFIRM: assumed from typical web hosting]. Your email and password go directly to Supabase, not through Cloudflare | May be outside your country, depending on where you connect [TO CONFIRM] |
| [TO CONFIRM: email delivery company and country] | Sending account emails such as sign-up confirmation and password reset | Email address | [TO CONFIRM] |

To avoid sending data to our server, use the app without an account. To avoid sending ML Kit information, enter food by hand instead of using photo recognition.

## 7. Your rights

You may ask to access, correct, or delete your personal information, ask us to stop processing it, or withdraw consent. You can view, edit, and export food records in the app. For anything else, use the contact below. A legal guardian or authorized representative may also make a request.

## 8. Children

Hankan is not directed at children under 14. [TO CONFIRM: the app does not currently check age.] If we learn that we have collected information from a child under 14, we will delete it without delay.

## 9. Security

- Traffic between the app and the server is encrypted with HTTPS.
- Database rules let only the signed-in owner read or change their food records.
- Sign-in tokens are kept in the phone's secure storage.

The app does not separately encrypt food records stored on your phone, so please use a screen lock.

We do not use cookies or advertising identifiers to track behavior. Usage analytics from the photo recognition tool are handled as described in section 2.

## 10. Contact

- Privacy contact: [TO CONFIRM: name or role]
- Email: [TO CONFIRM: a contact address you are comfortable publishing]

In South Korea you can also contact the Personal Information Dispute Mediation Committee (1833-6972, kopico.go.kr) or the Personal Information Infringement Report Center (118, privacy.kisa.or.kr).

## 11. Changes

We will announce changes on this page or in the app before they take effect and keep earlier versions available.

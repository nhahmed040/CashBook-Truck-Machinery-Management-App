/* Connection to the Firebase project shared by TruckBook, CashBook and Construction Project Management: one account works
   in all three. These values are identifiers, not passwords: the database rules decide who can read or write what.
   TruckBook keeps its data under truckbook/ in that database (see sync.js), apart from the other apps. */
window.CB_CLOUD_DEFAULTS = {
  dbUrl: 'https://cashbook-1cebb-default-rtdb.firebaseio.com',
  apiKey: 'AIzaSyCoaw_sMJraqsDGxoDmO5dLeJRsMCN99D8',
  // Web client ID of the Google provider (Firebase -> Authentication -> Sign-in method -> Google). Android app only.
  googleClientId: '230003433667-c7o68go2f96onii0quo4g4qhibeqkc5u.apps.googleusercontent.com'
};

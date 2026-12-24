// What the form service accepts, so that the page can say what is wrong before anything is sent. The service has the
// same in its appsettings.json ("Rules"), checks it again, and is the one that decides; tests/form.spec.ts checks that
// the two are the same.

/** The most characters a name, email address or phone number, and a message, may have. */
export const limits = { field: 200, message: 10_000 };

/** For the browser's pattern attribute, which must match the whole value. */
export const patterns = {
  email: String.raw`[^@\s]+@[^@\s]+\.[^@\s]+`, // something, @, something, a dot, something
  phone: String.raw`[\s\-\(\)\.\+]*(?:\d[\s\-\(\)\.\+]*){7,15}`, // 7 to 15 digits; spaces, - ( ) . + between them
};

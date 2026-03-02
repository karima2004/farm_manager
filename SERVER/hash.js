const bcrypt = require('bcrypt');

const password = '1234'; // mot de passe que tu veux
const saltRounds = 10;

bcrypt.hash(password, saltRounds).then(hash => {
  console.log('HASH:', hash);
});

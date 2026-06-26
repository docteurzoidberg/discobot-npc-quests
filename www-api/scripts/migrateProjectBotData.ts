import fs from 'fs';

const databasePath = process.env.DATABASE_PATH || './data/import';
const databaseFile = `${databasePath}/database.json`;

/*
console.log(generateID(0)); // outputs "AA"
console.log(generateID(25)); // outputs "AZ"
console.log(generateID(26)); // outputs "BA"
console.log(generateID(701)); // outputs "ZZ"
console.log(generateID(702)); // outputs "AAA"
console.log(generateID(18278)); // outputs "AZZ"
console.log(generateID(18279)); // outputs "BAA"
*/

function generateID(index: number): string {
  let numChars = 2; // number of characters in ID
  let charset = "ABCDEFGHIJKLMNOPQRSTUVWXYZ"; // character set for ID
  let id = ""; // initialize ID string
  index += charset.length;
  while (index >= 0) {
    let digit = index % charset.length; // get current digit
    id = charset[digit] + id; // prepend current character to ID
    index = Math.floor(index / charset.length) - 1; // move to next digit
    numChars++; // increment number of characters in ID
    // check if ID needs to be extended
    if (digit === charset.length - 1) {
      numChars++;
    }
    charset = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".repeat(numChars); // update character set for longer IDs
  }
  return id;
}

const database = JSON.parse(fs.readFileSync(databaseFile, 'utf8'));

for (const key in database) {
  let index = 0;
  console.log(key);
  const chanDb = database[key];
}

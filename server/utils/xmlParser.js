const xml2js = require('xml2js');

async function parseXMLtoJSON(xmlData) {
  const parser = new xml2js.Parser({ explicitArray: false });
  return await parser.parseStringPromise(xmlData);
}

module.exports = { parseXMLtoJSON };

// One place for the shop's settings.
export const SITE = {
  name: 'AquariumShop.sg',
  origin: 'https://aquariumshop.sg',
  company: 'Yong Aquarium Trading',
  checkoutHost: 'https://fishlist.com.sg', // cart hand-over goes here
  fishlist: 'https://fishlist.com.sg',
  email: 'enquiry@fishlist.com.sg',
  address: '35 Tan Kim Cheng Road, #02-11, Singapore 266637',
  street: '35 Tan Kim Cheng Road, #02-11', postcode: '266637',
  shipping: 10, freeFrom: 100,
  preview: true,             // true = noindex everywhere and robots.txt blocks all crawlers
  assistant: false,          // true = the chat in the tank builder is shown to everyone; until then only at /build?assistant=1
  returnsConfirmed: false,   // true = values in RETURNS are final: brackets disappear and JSON-LD gets a return policy
};
// Draft values. Shown in [ ] until returnsConfirmed is true.
export const RETURNS = { report: '7', changeMind: '14', paidBy: 'the customer', plants: '24 hours', refund: '10' };

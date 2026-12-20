import { test, expect } from '../fixtures';
import { shopper } from './shopper';

test('a shopper completes a purchase', async ({ loginPage, cartPage, checkoutPage }) => {
  await loginPage.goto();
  await loginPage.login(shopper.username, shopper.password);
  await cartPage.addProductByIndex(0);
  await cartPage.cartIcon.click();
  await cartPage.checkoutButton.click();
  await checkoutPage.fillShippingInfo('John', 'Doe', '12345');
  await checkoutPage.continue();
  await expect(checkoutPage.finishButton).toBeVisible();
});

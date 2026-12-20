# A real diagnosis

[← Back to the README](../README.md)

The answer of `openai/gpt-oss-120b` (Groq) to the failure of [`demo/checkout.spec.ts`](../demo/checkout.spec.ts), without edits. The answer changes a little on every run.

![The checkout page with "Doe" in the first name field, an empty last name and the message "Error: Last Name is required"](images/failed-page.png)

**What really happens:** Sauce Demo has a user with bugs on purpose. When that user types the last name, the app writes it in the first name field.

**What the AI got right:** the cause, the evidence and that the problem is in the app. **What it missed:** that "Doe" ended up in the first name field. The markup it proposes is a guess, because it cannot see the code of the app.

---

### Root cause  
After clicking **Continue**, the checkout form shows the validation alert *“Error: Last Name is required”*, meaning the value entered in the **Last Name** field was not registered, so the **Finish** button never appears.

### Where the problem is  
**App** – the test filled the field successfully (Playwright reported “OK”), but the page still reports the field as empty, indicating a mismatch or bug in the application's handling of the *last name* input.

### Fix  
Verify and correct the checkout form’s markup or JavaScript binding for the last‑name field. For example, ensure the field uses the expected attribute:

```html
<!-- correct markup -->
<input data-test="lastName" id="last-name" name="lastName" … />
```

If the attribute is misspelled (e.g., `data-test="last-name"`), update it to `data-test="lastName"` or adjust the test selector accordingly.

### Prevention  
Add a UI‑level unit test that asserts the checkout form accepts a valid last‑name input without showing the required‑field error.


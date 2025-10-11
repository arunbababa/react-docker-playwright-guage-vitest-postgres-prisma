
import { Step, BeforeSuite, AfterSuite } from "gauge-ts";
import { goto, openBrowser, closeBrowser } from 'taiko';
import { chromium, Browser, BrowserContext, Page } from 'playwright';

let browser: Browser;
let context: BrowserContext;
let page: Page;

export default class StepImplementation {
    @BeforeSuite()
    public async beforeSuite() {
        await openBrowser({ headless: true });
        // Playwright用のページも初期化
        browser = await chromium.launch({ headless: true });
        context = await browser.newContext();
        page = await context.newPage();
    }

    @AfterSuite()
    public async afterSuite() {
        await closeBrowser();
        if (browser) {
            await browser.close();
        }
    };

    @Step("Open Todo application using TAIKO")
    public async openTodoUsingTaiko() {
        await goto("http://localhost:5173/");
    }

    @Step("Open Todo application using playwright")
    public async openTodoUsingPlaywright() {
        await page.goto('http://localhost:5173/');
        await page.getByRole('button', { name: 'タスクを追加する' }).click();
    }
}

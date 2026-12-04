import type { PartialMessages } from "@/i18n/messages";
import common from "./common";
import layout from "./layout";
import ui from "./ui";
import home from "./home";
import content from "./content";
import forms from "./forms";
import shop from "./shop";
import product from "./product";
import cart from "./cart";
import checkout from "./checkout";
import account from "./account";
import reminders from "./reminders";
import mail from "./mail";
import offer from "./offer";
import pay from "./pay";
import inquiry from "./inquiry";
import configurator from "./configurator";

/** UI texts – bks. One file per namespace; missing keys fall back to German. */
const messages: PartialMessages = { common, layout, ui, home, content, forms, shop, product, cart, checkout, account, reminders, mail, offer, pay, inquiry, configurator };

export default messages;

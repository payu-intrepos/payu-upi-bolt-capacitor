import { Component } from '@angular/core';
import { AlertController } from '@ionic/angular';
import { sha512 } from 'js-sha512';

declare var PayUUpiBoltUiCordova: any;

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
})
export class HomePage {

  amount: string = '1';
  mobileNumber: string = '918437123405';
  selectedValue: string = 'ALL';
  isChecked: boolean = false;

  constructor(private alertController: AlertController) {}

  async showAlert(message: any) {
  let displayMessage: string;

  if (message === undefined || message === null) {
    displayMessage = 'No message provided';
  } else if (typeof message === 'object') {
    try {
      displayMessage = JSON.stringify(message, null, 2); // pretty print
    } catch (e) {
      displayMessage = 'Error displaying message object';
    }
  } else {
    displayMessage = String(message);
  }

  const alert = await this.alertController.create({
    header: 'Alert',
    message: `<pre>${displayMessage}</pre>`, // preserves formatting
    buttons: ['OK']
  });

  await alert.present();
}

responseCallBack = (response: any) => {
  console.log('responseCallBack : ', JSON.stringify(response, null, 2));

  if ("generateHash" in response) {
      this.handleHashGeneration(JSON.stringify(response));
  } else if (
    'onPayUSuccess' in response ||
    'onPayUFailure' in response ||
    'onPayUCancel' in response ||
    'isUPIBoltEnabled' in response ||
    'onError' in response ||
    'onReset' in response ||
    'onClearCache' in response ||
    'onIsRegistered' in response
  ) {
    this.showAlert(response);
  }
};

  async initSdk() {
    const currentTimeMillis = new Date().getTime();
    const initParams = {
      merchantName: 'PayU',
      merchantKey: 'smsplus',
      phone: this.mobileNumber,
      email: 'upi@email.com',
      refId: 'payu_' + currentTimeMillis,
      pluginTypes: ["BHIM"],
      issuingBanks: ["AXIS"],
      isProduction: false,
      clientId: "DMRC",
      excludedBanksIINs: []
    };

    PayUUpiBoltUiCordova.initSDK(this.responseCallBack, initParams);
  }

  async registerAndPay() {
    const currentTimeMillis = new Date().getTime();

    const paymentParams = {
      amount: this.amount,
      productInfo: 'payu',
      firstName: 'Aswath',
      surl: 'https://payuresponse.firebaseapp.com/success',
      furl: 'https://payuresponse.firebaseapp.com/success',
      ios_surl: 'https://payuresponse.firebaseapp.com/success',
      ios_furl: 'https://payuresponse.firebaseapp.com/success',
      initiationMode: '10',
      purpose: '00',
      udf1: 'udf1',
      udf2: 'udf2',
      udf3: 'udf3',
      udf4: 'udf4',
      udf5: 'udf5',
      txnId: 'payu_' + currentTimeMillis,
      isCCTxnEnabled: this.isChecked
    };

    PayUUpiBoltUiCordova.registerAndPay(this.responseCallBack, paymentParams);
  }

  async reset() {
    PayUUpiBoltUiCordova.reset(this.responseCallBack);
  }

  async isRegistered() {
    const pg = "BHIM";
    PayUUpiBoltUiCordova.isRegistered(this.responseCallBack, pg);
  }

  async clearCache() {
    const pg = "BHIM";
    PayUUpiBoltUiCordova.clearCache(this.responseCallBack, pg);
  }

  async isUPIBoltEnabled() {
    PayUUpiBoltUiCordova.isUPIBoltEnabled(this.responseCallBack);
  }

  async openUPIManagement() {
    const managementScreenType = this.selectedValue;
    PayUUpiBoltUiCordova.openUPIManagement(this.responseCallBack, managementScreenType);
  }

  async handleHashGeneration(map: any): Promise<void> {
    const parsedData = JSON.parse(map);

    const hashData = parsedData.generateHash.hashString;
    const hashName = parsedData.generateHash.hashName;

    console.log('handleHashGeneration Data received from Android:', map);

    const hash = await this.generateHashFromSDK(hashData, 'admin');

    console.log('handleHashGeneration hash generated is : ', hash);

    const hashMap: Map<string, string> = new Map<string, string>();
    hashMap.set('hashName', hashName);
    hashMap.set(hashName, hash);

    const hashJson = await this.mapToJson(hashMap);
    console.log('handleHashGeneration hash generated forwarded is : ', hashJson);

    PayUUpiBoltUiCordova.hashGenerated(hashJson);
  }

async mapToJson(map: Map<string, string>): Promise<{ [key: string]: string }> {
  const obj: { [key: string]: string } = {};
  map.forEach((value, key) => {
    obj[key] = value;
  });
  return obj; // <-- Return object, not JSON string
}

  async calculateHash(hashString: string): Promise<string> {
    console.log('calculateHash Data received from Android: hashString : ', hashString);
    return sha512(hashString);
  }

  async generateHashFromSDK(hashData: string, salt: string): Promise<string> {
    console.log('generateHashFromSDK Data received from Android: hashdata : ', hashData + " salt : ", salt);
    return this.calculateHash(`${hashData}${salt}`);
  }
}

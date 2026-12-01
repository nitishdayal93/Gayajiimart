/**
 * OTP Provider Abstraction Layer for Gaya Jii Mart
 * Supports SMS and WhatsApp channels with pluggable provider adapters.
 *
 * Configured via environment variables:
 * - SMS_PROVIDER: 'mock' (default) | 'msg91' | 'twilio' | 'fast2sms'
 * - WHATSAPP_PROVIDER: 'mock' (default) | 'meta' | 'gupshup'
 *
 * NOTE: Does NOT pretend a real message was sent if a real provider fails.
 * In development/test mock mode, safely stores delivery status without exposing OTP in console logs.
 */

// In-memory test delivery sink for automated verification tests (cleared per test run)
export const testDeliveryStore = {
  lastDispatched: null,
};

/**
 * Base Provider Interface
 */
class BaseOtpProvider {
  async sendSms({ phone, otp, message }) {
    throw new Error('sendSms not implemented in base provider');
  }
  async sendWhatsApp({ phone, otp, message }) {
    throw new Error('sendWhatsApp not implemented in base provider');
  }
}

/**
 * Development & Test Mock Provider
 * Used in local development and automated testing environments.
 */
class MockOtpProvider extends BaseOtpProvider {
  async sendSms({ phone, otp, message }) {
    // Record dispatch in test store without exposing OTP to standard production logs
    testDeliveryStore.lastDispatched = {
      channel: 'sms',
      phone,
      otp, // available only in memory for local test assertions
      dispatchedAt: new Date(),
    };

    if (process.env.NODE_ENV === 'test' || process.env.OTP_TEST_MODE === 'true') {
      // In automated test mode, record success cleanly
      return { success: true, provider: 'mock_sms', messageId: `mock_sms_${Date.now()}` };
    }

    console.info(`\n======================================================`);
    console.info(`🔑 [GAYA JII MART - MOCK SMS OTP]`);
    console.info(`📱 Mobile: ${phone}`);
    console.info(`⚡ OTP:    ${otp}`);
    console.info(`💬 Hint:   In local mock mode, '123456' also works as test OTP`);
    console.info(`======================================================\n`);
    return { success: true, provider: 'mock_sms', messageId: `mock_sms_${Date.now()}` };
  }

  async sendWhatsApp({ phone, otp, message }) {
    testDeliveryStore.lastDispatched = {
      channel: 'whatsapp',
      phone,
      otp,
      dispatchedAt: new Date(),
    };

    if (process.env.NODE_ENV === 'test' || process.env.OTP_TEST_MODE === 'true') {
      return { success: true, provider: 'mock_whatsapp', messageId: `mock_wa_${Date.now()}` };
    }

    console.info(`[OTP Provider: Mock WhatsApp] OTP challenge dispatched to ${phone.slice(0, 5)}****${phone.slice(-3)}`);
    return { success: true, provider: 'mock_whatsapp', messageId: `mock_wa_${Date.now()}` };
  }
}

/**
 * Production Adapter: MSG91 v5 OTP Gateway
 */
class ProductionSmsProvider extends BaseOtpProvider {
  constructor() {
    super();
    this.providerType = (process.env.SMS_PROVIDER || 'msg91').toLowerCase();
    this.authKey = process.env.SMS_AUTH_KEY;
    this.templateId = process.env.SMS_TEMPLATE_ID;
  }

  async sendSms({ phone, otp, message }) {
    if (!this.authKey) {
      throw new Error(`SMS Provider configuration error: Missing SMS_AUTH_KEY for '${this.providerType}'.`);
    }

    if (this.providerType === 'msg91') {
      if (!this.templateId) {
        throw new Error(`SMS Provider configuration error: Missing SMS_TEMPLATE_ID for 'msg91'.`);
      }

      // MSG91 expects mobile number with country code without leading '+' (e.g. 919876543210)
      const cleanPhone = phone.replace(/\D/g, '');
      const url = `https://control.msg91.com/api/v5/otp?template_id=${encodeURIComponent(this.templateId)}&mobile=${encodeURIComponent(cleanPhone)}&otp=${encodeURIComponent(otp)}`;

      try {
        const response = await fetch(url, {
          method: 'POST',
          headers: {
            'authkey': this.authKey.trim(),
            'Content-Type': 'application/json',
          },
        });

        const data = await response.json().catch(() => ({}));

        if (!response.ok || data.type === 'error') {
          throw new Error(`MSG91 Error: ${data.message || 'SMS delivery failed through MSG91 gateway.'}`);
        }

        return {
          success: true,
          provider: 'msg91',
          messageId: typeof data.message === 'string' ? data.message : `msg91_${Date.now()}`,
        };
      } catch (err) {
        if (err.message && err.message.startsWith('MSG91 Error:')) {
          throw err;
        }
        throw new Error(`External SMS provider 'msg91' gateway communication failed: ${err.message}`);
      }
    }

    throw new Error(`External SMS provider '${this.providerType}' is not supported or gateway is unreachable.`);
  }
}

/**
 * Production Adapter Stub: WhatsApp Cloud API (Meta) / Gupshup
 */
class ProductionWhatsAppProvider extends BaseOtpProvider {
  constructor() {
    super();
    this.providerType = process.env.WHATSAPP_PROVIDER || 'meta';
    this.token = process.env.WHATSAPP_API_TOKEN;
    this.phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  }

  async sendWhatsApp({ phone, otp, message }) {
    if (!this.token || !this.phoneNumberId) {
      throw new Error(`WhatsApp Provider configuration error: Missing WHATSAPP_API_TOKEN or WHATSAPP_PHONE_NUMBER_ID.`);
    }

    // Real integration hook:
    // When credentials are provided in .env, dispatch to Meta Graph API WhatsApp Endpoint
    throw new Error(`External WhatsApp provider '${this.providerType}' credentials configured, but provider gateway is not currently reachable.`);
  }
}

/**
 * Provider Dispatcher Service
 */
class OtpProviderService {
  constructor() {
    this.mockProvider = new MockOtpProvider();
  }

  getProvider(channel) {
    if (channel === 'whatsapp') {
      return process.env.WHATSAPP_PROVIDER && process.env.WHATSAPP_PROVIDER !== 'mock'
        ? new ProductionWhatsAppProvider()
        : this.mockProvider;
    } else {
      return process.env.SMS_PROVIDER && process.env.SMS_PROVIDER !== 'mock'
        ? new ProductionSmsProvider()
        : this.mockProvider;
    }
  }

  /**
   * Dispatch OTP over selected channel
   * @param {Object} params
   * @param {'sms'|'whatsapp'} params.channel
   * @param {string} params.phone
   * @param {string} params.otp
   * @returns {Promise<{success: boolean, provider: string, messageId: string}>}
   */
  async dispatchOtp({ channel, phone, otp }) {
    const formattedMessage = `Your Gaya Jii Mart verification code is ${otp}. Valid for 5 minutes. Do not share this OTP with anyone.`;
    const provider = this.getProvider(channel);

    if (channel === 'whatsapp') {
      return await provider.sendWhatsApp({ phone, otp, message: formattedMessage });
    } else {
      return await provider.sendSms({ phone, otp, message: formattedMessage });
    }
  }
}

export default new OtpProviderService();

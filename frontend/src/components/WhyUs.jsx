import { FiCheckCircle, FiShield, FiTruck, FiCreditCard } from 'react-icons/fi';

const features = [
  {
    id: 1,
    icon: FiCheckCircle,
    title: '100% Quality Checked',
    description: 'Fresh local sabzi, authentic Ramna Tilkut, and sealed grocery staples inspected daily.',
    iconBg: 'bg-[#F8EEF6] text-[#FF5A0A] border-[#E7B0DE]'
  },
  {
    id: 2,
    icon: FiTruck,
    title: 'Express 2-Hr Delivery',
    description: 'Fast doorstep delivery across Gaya, AP Colony, Bodh Gaya, Ramna & Manpur.',
    iconBg: 'bg-[#F8EEF6] text-[#FF5A0A] border-[#E7B0DE]'
  },
  {
    id: 3,
    icon: FiCreditCard,
    title: 'Cash on Delivery & UPI',
    description: 'Pay conveniently upon doorstep arrival via cash, Google Pay, PhonePe, or card.',
    iconBg: 'bg-[#F8EEF6] text-[#FF5A0A] border-[#E7B0DE]'
  },
  {
    id: 4,
    icon: FiShield,
    title: 'Trusted Local Support',
    description: 'Direct phone & WhatsApp support based right here at GB Road & Tower Chowk, Gaya.',
    iconBg: 'bg-[#F8EEF6] text-[#FF5A0A] border-[#E7B0DE]'
  }
];

const WhyUs = () => {
  return (
    <section className="py-8 sm:py-10 bg-[#F8EEF6]/70 border-y border-[#E7B0DE]/60">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-xl mx-auto mb-7">
          <span className="text-[10px] font-black uppercase tracking-wider text-[#400849] bg-white px-3 py-1 rounded-full border border-[#E7B0DE] shadow-2xs">
            LOCAL PROMISE
          </span>
          <h2 className="text-xl sm:text-2xl font-black text-[#400849] mt-2 tracking-tight uppercase">
            Why Gaya Shoppers Trust Gaya Jii Mart
          </h2>
          <p className="text-[#400849]/70 text-xs sm:text-sm mt-1 font-medium">
            Bringing convenience, genuine local prices, and fastest delivery to every home in Gaya.
          </p>
        </div>

        {/* 4 Feature Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
          {features.map((item) => {
            const IconComponent = item.icon;
            return (
              <div
                key={item.id}
                className="bg-white p-4 sm:p-5 rounded-2xl border border-[#E7B0DE]/70 shadow-2xs hover:shadow-md hover:border-[#FF5A0A] transition-all flex flex-col items-start"
              >
                <div className={`w-10 h-10 rounded-xl border flex items-center justify-center mb-3 shadow-2xs ${item.iconBg}`}>
                  <IconComponent className="w-5 h-5" />
                </div>
                <h3 className="font-bold text-[#400849] text-sm mb-1">
                  {item.title}
                </h3>
                <p className="text-xs text-[#400849]/70 leading-relaxed font-normal">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>

      </div>
    </section>
  );
};

export default WhyUs;
function BaseTaxRates() {
 const taxRates = [
 {
 id: 1,
 startDate: '01-01-1991',
 rate1: '$13.5000',
 rate1Ceiling: '0.00',
 rate2: '$13.5000',
 rate2Ceiling: '0.00',
 rate3: '$13.5000',
 pfCeiling: '200.00',
 type: 'Spirits',
 taxAuthority: 'TTB',
 createdBy: 'WS Setup',
 },
 {
 id: 2,
 startDate: '01-01-2018',
 rate1: '$2.7000',
 rate1Ceiling: '100,000.00',
 rate2: '$13.3400',
 rate2Ceiling: '22,230,000.00',
 rate3: '$13.5000',
 pfCeiling: '200.00',
 type: 'Spirits',
 taxAuthority: 'TTB',
 createdBy: 'WS Setup',
 },
 ]

 const handleDelete = (id) => {
 console.log('Delete tax rate:', id)
 // TODO: Implement delete functionality
 }

 return (
 <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
 {/* Header Section */}
 <div className="mb-8">
 <div className="flex items-center gap-3 mb-4">
 
 <span className="text-caption text-accent-gold uppercase tracking-widest">
 Settings
 </span>
 </div>
 <h1 className="text-title text-txt-primary mb-4">
 Manage Base Tax Rates
 </h1>
 </div>

 {/* Informational Text */}
 <div className="relative overflow-hidden rounded-card bg-surface border border-border-subtle p-6 mb-6">
 <div className="space-y-3">
 <p className="text-txt-secondary leading-relaxed">
 Base rates are applied to ALL spirits unless a custom rate is set. Changing these rates will have a profound impact on tax calculations! The rate with the most recent Start Date is the default rate in use today.
 </p>
 <p className="text-txt-secondary leading-relaxed">
 Edits are NOT retroactive to previously calculated tax accruals. To apply a changed rate, you must unship and reship an order, or re-enter tax paid TIBs, taxable losses, etc.
 </p>
 <p className="text-txt-secondary leading-relaxed">
 Start dates begin at 12:00 AM, and the previous rate is considered active until this time. Please DO NOT DELETE or MODIFY rates added by WS Setup unless advised by support.
 </p>
 </div>
 </div>

 {/* Action Buttons */}
 <div className="flex flex-wrap gap-3 mb-6">
 <button className="px-5 py-2.5 bg-surface border border-border text-txt-secondary rounded-card hover:border-border-hover hover:text-accent-gold transition-colors duration-150 font-medium ">
 Export to Excel
 </button>
 <button className="px-5 py-2.5 bg-surface border border-border text-txt-secondary rounded-card hover:border-border-hover hover:text-accent-gold transition-colors duration-150 font-medium ">
 Export to PDF
 </button>
 <button className="px-5 py-2.5 bg-accent-gold text-txt-inverse rounded-card transition-colors duration-150 font-semibold hover:">
 Add New
 </button>
 <button className="px-5 py-2.5 bg-surface border border-border text-txt-secondary rounded-card hover:border-border-hover hover:text-accent-gold transition-colors duration-150 font-medium ">
 Cancel Changes
 </button>
 <button className="px-5 py-2.5 bg-accent-gold text-txt-inverse rounded-card transition-colors duration-150 font-semibold hover:">
 Save Changes
 </button>
 </div>

 {/* Data Table */}
 <div className="relative overflow-hidden rounded-card bg-surface border border-border ">
 {/* Background decoration */}
 
 <div className="relative overflow-x-auto">
 <table className="min-w-full divide-y divide-border-subtle">
 <thead className="bg-raised">
 <tr>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Start Date
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Rate 1
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Rate 1 Ceiling
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Rate 2
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Rate 2 Ceiling
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Rate 3
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 PF Ceiling
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Type
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Tax Authority
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Created By
 </th>
 <th scope="col" className="px-6 py-4 text-left text-xs font-semibold text-txt-secondary uppercase tracking-wider">
 Action
 </th>
 </tr>
 </thead>
 <tbody className="bg-surface divide-y divide-border-subtle">
 {taxRates.map((rate) => (
 <tr key={rate.id} className="hover:bg-raised transition-colors duration-150">
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-primary font-medium">{rate.startDate}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-primary">{rate.rate1}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-primary">{rate.rate1Ceiling}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-primary">{rate.rate2}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-primary">{rate.rate2Ceiling}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-primary">{rate.rate3}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-primary">{rate.pfCeiling}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-primary">{rate.type}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-primary">{rate.taxAuthority}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <div className="text-txt-primary">{rate.createdBy}</div>
 </td>
 <td className="px-6 py-4 whitespace-nowrap">
 <button
 onClick={() => handleDelete(rate.id)}
 className="text-red-400 hover:text-red-300 transition-colors duration-150 font-medium flex items-center gap-1"
 >
 <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
 </svg>
 Delete
 </button>
 </td>
 </tr>
 ))}
 </tbody>
 </table>
 </div>
 </div>
 </div>
 )
}

export default BaseTaxRates

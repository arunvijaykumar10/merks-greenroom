import { useRef, useState, forwardRef, useImperativeHandle } from 'react';

import { TabContentLayout } from '../shared';
import { PayeePaymentSection } from './PayeePaymentMethodSection';
import { PayeeChildTrustPaymentSection } from './PayeeChildTrustPaymentSection';

import type { TabRef, TabSectionRef } from '../shared/types';

interface PaymentDetailsTabProps {
  payeeId: number;
  isRepresentativeDialog: boolean;
  principalsPayeeId?: number;
}

export const PaymentDetailsTab = forwardRef<TabRef, PaymentDetailsTabProps>(
  (
    {
      payeeId,
      isRepresentativeDialog: _isRepresentativeDialog,
      principalsPayeeId: _principalsPayeeId,
    },
    ref
  ) => {
    const [isNavigating, setIsNavigating] = useState(false);
    const paymentSectionRef = useRef<TabSectionRef>(null);
    const childTrustPaymentRef = useRef<TabSectionRef>(null);

    useImperativeHandle(ref, () => ({
      validate: async () => {
        const refs = [paymentSectionRef.current, childTrustPaymentRef.current];
        const results = await Promise.all(
          refs.map(async (sectionRef) => {
            if (!sectionRef) return true;
            return await sectionRef.validate();
          })
        );
        return results.every(Boolean);
      },
      submit: async (targetPayeeId?: number) => {
        setIsNavigating(true);
        try {
          const refs = [paymentSectionRef.current, childTrustPaymentRef.current];

          for (const sectionRef of refs) {
            if (sectionRef?.isEditing()) {
              await sectionRef.submit(targetPayeeId);
            }
          }
        } finally {
          setIsNavigating(false);
        }
      },
      getUnsavedSections: () => {
        const editingSections: string[] = [];

        if (paymentSectionRef.current?.isEditing()) {
          editingSections.push('Payment Method');
        }
        if (childTrustPaymentRef.current?.isEditing()) {
          editingSections.push('Child Trust Payment');
        }

        return editingSections;
      },
    }));

    return (
      <TabContentLayout>
        <PayeePaymentSection
          ref={paymentSectionRef}
          payeeId={payeeId}
          isNavigating={isNavigating}
        />
        <PayeeChildTrustPaymentSection
          ref={childTrustPaymentRef}
          payeeId={payeeId}
          isNavigating={isNavigating}
        />
      </TabContentLayout>
    );
  }
);

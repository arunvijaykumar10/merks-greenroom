import { useRef, useState, forwardRef, useImperativeHandle } from 'react';

import { CostCodeReferenceOverlay } from 'src/components/form-fields';

import { TabContentLayout } from '../shared';
import { PayeeBenefitsSection } from './PayeeBenefitsSection';
import { PayeeAllowancesSection } from './PayeeAllowancesSection';
import { PayeeIncrementsSection } from './PayeeIncrementsSection';
import { PayeeUnionDetailsSection } from './PayeeUnionDetailsSection';
import { PayeePaymentRatesSection } from './PayeePaymentRatesSection';

import type { TabRef, TabSectionRef } from '../shared/types';

interface WorkCompensationTabProps {
  payeeId: number;
  isRepresentativeDialog: boolean;
  principalsPayeeId?: number;
}

export const WorkCompensationTab = forwardRef<TabRef, WorkCompensationTabProps>(
  (
    {
      payeeId,
      isRepresentativeDialog: _isRepresentativeDialog,
      principalsPayeeId: _principalsPayeeId,
    },
    ref
  ) => {
    const unionDetailsRef = useRef<TabSectionRef>(null);
    const benefitsRef = useRef<TabSectionRef>(null);
    const paymentRatesRef = useRef<TabSectionRef>(null);
    const incrementsRef = useRef<TabSectionRef>(null);
    const allowancesRef = useRef<TabSectionRef>(null);
    const [isNavigating, setIsNavigating] = useState(false);

    useImperativeHandle(ref, () => ({
      validate: async () => {
        const refs = [
          unionDetailsRef.current,
          benefitsRef.current,
          paymentRatesRef.current,
          incrementsRef.current,
          allowancesRef.current,
        ];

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
          const refs = [
            unionDetailsRef.current,
            benefitsRef.current,
            paymentRatesRef.current,
            incrementsRef.current,
            allowancesRef.current,
          ];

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

        if (unionDetailsRef.current?.isEditing()) {
          editingSections.push('Union Details');
        }
        if (benefitsRef.current?.isEditing()) {
          editingSections.push('Benefits');
        }
        if (paymentRatesRef.current?.isEditing()) {
          editingSections.push('Payment Rates');
        }
        if (incrementsRef.current?.isEditing()) {
          editingSections.push('Increments');
        }
        if (allowancesRef.current?.isEditing()) {
          editingSections.push('Allowances');
        }

        return editingSections;
      },
    }));

    return (
      <>
        <TabContentLayout>
          <PayeeUnionDetailsSection
            ref={unionDetailsRef}
            payeeId={payeeId}
            isRepresentativeDialog={_isRepresentativeDialog}
            principalsPayeeId={_principalsPayeeId}
            isNavigating={isNavigating}
          />
          <PayeeBenefitsSection
            ref={benefitsRef}
            payeeId={payeeId}
            isRepresentativeDialog={_isRepresentativeDialog}
            principalsPayeeId={_principalsPayeeId}
            isNavigating={isNavigating}
          />
          <PayeePaymentRatesSection
            ref={paymentRatesRef}
            payeeId={payeeId}
            isRepresentativeDialog={_isRepresentativeDialog}
            principalsPayeeId={_principalsPayeeId}
            isNavigating={isNavigating}
          />
          <PayeeIncrementsSection
            ref={incrementsRef}
            payeeId={payeeId}
            isRepresentativeDialog={_isRepresentativeDialog}
            principalsPayeeId={_principalsPayeeId}
            isNavigating={isNavigating}
          />
          <PayeeAllowancesSection
            ref={allowancesRef}
            payeeId={payeeId}
            isRepresentativeDialog={_isRepresentativeDialog}
            principalsPayeeId={_principalsPayeeId}
            isNavigating={isNavigating}
          />
        </TabContentLayout>
        <CostCodeReferenceOverlay />
      </>
    );
  }
);

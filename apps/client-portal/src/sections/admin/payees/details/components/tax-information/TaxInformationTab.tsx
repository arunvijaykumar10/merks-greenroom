import { useRef, useState, forwardRef, useImperativeHandle } from 'react';

import { TabContentLayout } from '../shared';
import { PayeeTaxElectionsSection } from './PayeeTaxElectionsSection';

import type { TabRef, TabSectionRef } from '../shared/types';

interface TaxInformationTabProps {
  payeeId: number;
}

export const TaxInformationTab = forwardRef<TabRef, TaxInformationTabProps>(({ payeeId }, ref) => {
  const taxElectionsRef = useRef<TabSectionRef>(null);
  const [isNavigating, setIsNavigating] = useState(false);

  useImperativeHandle(ref, () => ({
    validate: async () => {
      if (!taxElectionsRef.current) return true;
      return await taxElectionsRef.current.validate();
    },
    submit: async (targetPayeeId?: number) => {
      setIsNavigating(true);
      try {
        if (taxElectionsRef.current?.isEditing()) {
          await taxElectionsRef.current.submit(targetPayeeId);
        }
      } finally {
        setIsNavigating(false);
      }
    },
    getUnsavedSections: () => {
      const editingSections: string[] = [];
      if (taxElectionsRef.current?.isEditing()) {
        editingSections.push('Tax Elections');
      }
      return editingSections;
    },
  }));

  return (
    <TabContentLayout>
      <PayeeTaxElectionsSection
        ref={taxElectionsRef}
        payeeId={payeeId}
        isNavigating={isNavigating}
      />
    </TabContentLayout>
  );
});

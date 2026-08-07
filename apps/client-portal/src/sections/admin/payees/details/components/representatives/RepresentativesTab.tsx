import { useSelector } from 'react-redux';
import { useRef, forwardRef, useImperativeHandle } from 'react';

import { useGetPayeeQuery } from 'src/pages/admin/payees/api';
import { selectCurrentCompanyId } from 'src/redux/slice/selectors';

import { TabContentLayout } from '../shared';
import { PayeeRepresentativesSection } from './PayeeRepresentativesSection';

import type { TabRef, TabSectionRef } from '../shared/types';

interface RepresentativesTabProps {
  payeeId: number;
  isRepresentativeDialog: boolean;
  principalsPayeeId?: number;
}

export const RepresentativesTab = forwardRef<TabRef, RepresentativesTabProps>(
  (
    {
      payeeId,
      isRepresentativeDialog: _isRepresentativeDialog,
      principalsPayeeId: _principalsPayeeId,
    },
    ref
  ) => {
    const currentCompanyId = useSelector(selectCurrentCompanyId);
    const { data: payeeData } = useGetPayeeQuery(
      {
        company_id: currentCompanyId || 0,
        payee_id: payeeId || 0,
      },
      { skip: !currentCompanyId || !payeeId }
    );

    const representatives = payeeData?.data?.engagement?.representatives;
    const representativesSectionRef = useRef<TabSectionRef>(null);

    useImperativeHandle(ref, () => ({
      validate: async () => (await representativesSectionRef.current?.validate()) ?? true,
      submit: async (targetPayeeId?: number) => {
        if (representativesSectionRef.current?.isEditing()) {
          await representativesSectionRef.current.submit(targetPayeeId);
        }
      },
      getUnsavedSections: () => {
        const editingSections: string[] = [];

        if (representativesSectionRef.current?.isEditing()) {
          editingSections.push('Representatives');
        }

        return editingSections;
      },
    }));

    return (
      <TabContentLayout>
        <PayeeRepresentativesSection
          ref={representativesSectionRef}
          representatives={representatives}
          payeeId={payeeId}
        />
      </TabContentLayout>
    );
  }
);

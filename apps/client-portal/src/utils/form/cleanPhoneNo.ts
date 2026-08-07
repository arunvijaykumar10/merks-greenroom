import _ from 'lodash';

export const cleanPhoneNumber = (phoneNumber: string | undefined | null): string | null =>
  phoneNumber
    ? _.join(
        _.filter(phoneNumber, (c) => _.isFinite(_.toNumber(c))),
        ''
      )
    : null;

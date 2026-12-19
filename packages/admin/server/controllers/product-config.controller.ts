import { OK } from '@muminbook/server/constants/http';
import { getUserId } from '@muminbook/server/requestOwner';
import catchErrors from '@muminbook/server/utils/catchErrors';
import {
  getProductConfig,
  updateProductConfig,
} from '../services/product-config.service.js';

export const getProductConfigHandler = catchErrors(async (_req, res) => {
  res.status(OK).json(await getProductConfig());
});

export const updateProductConfigHandler = catchErrors(async (req, res) => {
  res
    .status(OK)
    .json(await updateProductConfig(await getUserId(req), req.body));
});

import catchErrors from '@muminbook/server/utils/catchErrors';
import { OK } from '@muminbook/server/constants/http';
import FamilyTreeModel from '../models/family-tree.model.js';

export const getFamilyTreeHandler = catchErrors(async (req, res) => {
  const familyTree = await FamilyTreeModel.find().lean();

  return res.status(OK).json(familyTree);
});

// routes/download-user-data.js
/**
 * @swagger
 * components:
 *   schemas:
 *     downloadUsersData:
 *       type: object
 *       required:
 *         - campaign_id
 *       properties:
 *         campaign_id:
 *           type: string
 *           description: ID of the campaign
 *         fromDate:
 *           type: string
 *           format: date
 *           description: Start date for the data
 *         toDate:
 *           type: string
 *           format: date
 *           description: End date for the data
 *         exactDate:
 *           type: string
 *           format: date
 *           description: Specific date for the data
 *     downloadUsersDataResponse:
 *       type: object
 *       properties:
 *         error:
 *           type: boolean
 *           description: Indicates if there was an error
 *           example: false
 *         error_code:
 *           type: integer
 *           description: Error code
 *           example: 1002
 *         message:
 *           type: string
 *           description: Response message
 *           example: 'Data is downloaded'
 *     responses:
 *       200:
 *         description: Data is downloaded
 *         content:
 *           application/vnd.openxmlformats-officedocument.spreadsheetml.sheet:
 *             schema:
 *               type: string
 *               format: binary
 *       400:
 *         description: Bad Request
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: 'campaign_id is required'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: 'Unauthorized'
 *       403:
 *         description: Forbidden
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: 'Forbidden'
 *       500:
 *         description: Internal Server Error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: 'Internal Server Error'
 */

/**
 * @swagger
 * /api/download-users-data:
 *   get:
 *     summary: Download users data
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: campaign_id
 *         schema:
 *           type: string
 *         required: true
 *         description: ID of the campaign
 *       - in: query
 *         name: fromDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Start date for the data
 *       - in: query
 *         name: toDate
 *         schema:
 *           type: string
 *           format: date
 *         description: End date for the data
 *       - in: query
 *         name: exactDate
 *         schema:
 *           type: string
 *           format: date
 *         description: Specific date for the data
 *     responses:
 *       200:
 *         description: Data is downloaded
 *         content:
 *           application/vnd.openxmlformats-officedocument.spreadsheetml.sheet:
 *             schema:
 *               type: string
 *               format: binary
 *       400:
 *         description: Bad Request
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: 'campaign_id is required'
 *       401:
 *         description: Unauthorized
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: 'Unauthorized'
 *       403:
 *         description: Forbidden
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: 'Forbidden'
 *       500:
 *         description: Internal Server Error
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 error:
 *                   type: boolean
 *                   example: true
 *                 message:
 *                   type: string
 *                   example: 'Internal Server Error'
 */
const axios = require('axios');
const express = require('express');
const router = express.Router();

const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];

  if (token == null) {return res.sendStatus(401);}

  if (token !== process.env.ACCESS_TOKEN_SECRET) {
    return res.sendStatus(403);
  } else {
    next();
  }
};

router.get('/download-users-data', authenticateToken, async (req, res) => {
  const { campaign_id, fromDate, toDate, exactDate } = req.query;

  if (!campaign_id) {
    return res.status(400).json({
      error: true,
      message: 'campaign_id is required',
    });
  }

  let url = `https://stage.apidigitalcampaigns.mars.com/reports/get-users-data?campaign_id=${campaign_id}`;
  if (fromDate) {url += `&fromDate=${fromDate}`;}
  if (toDate) {url += `&toDate=${toDate}`;}
  if (exactDate) {url += `&exactDate=${exactDate}`;}

  let fileName = 'users_data';
  if (exactDate) {
    fileName += `_${exactDate}`;
  } else if (fromDate && toDate) {
    fileName += `_${fromDate}_to_${toDate}`;
  }

  try {
    const response = await axios.get(url, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36',
      },
      responseType: 'arraybuffer',
    });

    const excelBuffer = Buffer.from(response.data);

    res.set('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.set('Content-Disposition', `attachment; filename="users_data_${fileName}.xlsx"`);
    return res.status(200).send(excelBuffer);
  } catch (_error) {
    // console.error(error);
    return res.status(500).json({
      error: true,
      error_code: 1050,
      message: 'Internal Server Error',
    });
  }
});

module.exports = router;

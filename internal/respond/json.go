package respond

import "github.com/gin-gonic/gin"

func JSONSuccess(c *gin.Context, data any) {
	c.JSON(200, gin.H{
		"success": true,
		"data":    data,
	})
}

func JSONCreated(c *gin.Context, data any) {
	c.JSON(201, gin.H{
		"success": true,
		"data":    data,
	})
}

func JSONError(c *gin.Context, status int, message string) {
	c.JSON(status, gin.H{
		"success": false,
		"error": gin.H{
			"message": message,
		},
	})
}
